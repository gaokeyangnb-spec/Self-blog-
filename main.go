package main

import (
	"encoding/json"
	"html/template"
	"io"
	"io/ioutil"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type Post struct {
	ID          string    `json:"id"`
	Title       string    `json:"title"`
	TitleEN     string    `json:"title_en"`
	Content     string    `json:"content"`
	ContentEN   string    `json:"content_en"`
	Tags        []string  `json:"tags"`
	PublishedAt time.Time `json:"published_at"`
}

type AboutData struct {
	Name        string `json:"name"`
	Bio         string `json:"bio"`
	Location    string `json:"location"`
	Occupation  string `json:"occupation"`
	Email       string `json:"email"`
	Linkedin    string `json:"linkedin"`
	LinkedinURL string `json:"linkedin_url"`
	Avatar      string `json:"avatar"`
	Paragraph2  string `json:"paragraph2"`
	Paragraph3  string `json:"paragraph3"`
	Hobbies     []string `json:"hobbies"`
	// 英文版本字段
	NameEN        string `json:"name_en"`
	BioEN         string `json:"bio_en"`
	Paragraph2EN  string `json:"paragraph2_en"`
	Paragraph3EN  string `json:"paragraph3_en"`
	HobbiesEN     []string `json:"hobbies_en"`
}

var posts []Post
var aboutData AboutData
var adminPassword = "admin123" // 管理员密码，可修改

func init() {
	loadPosts()
	loadAboutData()
}

func loadPosts() {
	data, err := ioutil.ReadFile("data/posts.json")
	if err != nil {
		posts = []Post{}
		return
	}
	json.Unmarshal(data, &posts)
}

func savePosts() error {
	data, err := json.MarshalIndent(posts, "", "  ")
	if err != nil {
		return err
	}
	return ioutil.WriteFile("data/posts.json", data, 0644)
}

func loadAboutData() {
	data, err := ioutil.ReadFile("data/about.json")
	if err != nil {
		aboutData = AboutData{
			Name:        "刘佳铭 (James Liu)",
			Bio:         "2002年出生于北京，现居温哥华，是一名软件工程师。",
			Location:    "温哥华",
			Occupation:  "软件工程师",
			Email:       "jamesliu.jiaming@gmail.com",
			Linkedin:    "LinkedIn",
			LinkedinURL: "",
			Avatar:      "/static/images/avatar.jpg",
			Paragraph2:  "这个网站记录我的旅行见闻，以及对科技与人文的思考。大学期间，我有幸阅读过许多高质量的独立博客，它们深刻地影响了我的人生选择。因此，我也希望分享自己的想法，结识志同道合的伙伴，并在互相启发中继续前行。",
			Paragraph3:  "我相信生命的意义在于不断成长与体验，让一生变得自由、辽阔、值得回望；如果历史条件允许，我渴望能够参与到科技和社会变革中，为文明朝向我认为更好的方向贡献一份力量。",
			Hobbies:     []string{"旅行", "摄影", "写作", "魔术"},
		}
		return
	}
	json.Unmarshal(data, &aboutData)
	if aboutData.Avatar == "" {
		aboutData.Avatar = "/static/images/avatar.jpg"
	}
}

func saveAboutData() error {
	data, err := json.MarshalIndent(aboutData, "", "  ")
	if err != nil {
		return err
	}
	return ioutil.WriteFile("data/about.json", data, 0644)
}

func main() {
	r := gin.Default()

	r.SetFuncMap(template.FuncMap{
		"formatDate": func(t time.Time) string {
			return t.Format("2006年1月2日")
		},
		"formatDateEN": func(t time.Time) string {
			return t.Format("January 2, 2006")
		},
		"contains": func(slice []string, item string) bool {
			for _, s := range slice {
				if s == item {
					return true
				}
			}
			return false
		},
		"truncate": func(s string, maxLen int) string {
			if s == "" {
				return ""
			}
			// 先去除 HTML 标签，再截断纯文本
			re := regexp.MustCompile(`<[^>]*>`)
			s = re.ReplaceAllString(s, "")
			s = strings.TrimSpace(s)
			if s == "" {
				return ""
			}
			// 使用 rune 来正确处理 UTF-8 字符
			runes := []rune(s)
			if len(runes) <= maxLen {
				return s
			}
			if maxLen <= 0 {
				return "..."
			}
			return string(runes[:maxLen]) + "..."
		},
		"safeHTML": func(s string) template.HTML {
			return template.HTML(s)
		},
		"isEN": func(lang string) bool {
			return lang == "en"
		},
		"selectText": func(lang, zhText, enText string) string {
			if lang == "en" && enText != "" {
				return enText
			}
			return zhText
		},
	})

	r.LoadHTMLGlob("templates/*")
	r.Static("/static", "./static")

	r.GET("/", showAbout)
	r.GET("/about", showAbout)
	r.GET("/posts", showPosts)
	r.GET("/posts/:id", showPostDetail)
	r.GET("/tags", showTags)
	r.GET("/tags/:tag", showPostsByTag)

	r.GET("/admin", showAdminLogin)
	r.POST("/admin/login", adminLogin)
	r.GET("/admin/posts", adminPosts)
	r.GET("/admin/posts/new", showNewPost)
	r.POST("/admin/posts", createPost)
	r.GET("/admin/posts/:id/edit", showEditPost)
	r.POST("/admin/posts/:id", updatePost)
	r.POST("/admin/posts/:id/delete", deletePost)
	r.GET("/admin/about", adminAbout)
	r.POST("/admin/about", saveAdminAbout)
	r.POST("/admin/about/avatar", uploadAvatar)
	r.POST("/admin/upload/image", uploadPostImage)

	r.Run(":8080")
}

// 获取语言参数，默认中文
func getLang(c *gin.Context) string {
	lang := c.Query("lang")
	if lang == "en" {
		return "en"
	}
	return "zh"
}

func showAbout(c *gin.Context) {
	lang := getLang(c)
	c.HTML(http.StatusOK, "about.html", gin.H{
		"about": aboutData,
		"active": "about",
		"lang": lang,
	})
}

func showPosts(c *gin.Context) {
	lang := getLang(c)
	c.HTML(http.StatusOK, "posts.html", gin.H{
		"posts":  posts,
		"active": "posts",
		"lang": lang,
	})
}

func showPostDetail(c *gin.Context) {
	lang := getLang(c)
	id := c.Param("id")
	var post *Post
	for i := range posts {
		if posts[i].ID == id {
			post = &posts[i]
			break
		}
	}
	if post == nil {
		c.Status(http.StatusNotFound)
		return
	}
	c.HTML(http.StatusOK, "post_detail.html", gin.H{
		"post":   post,
		"active": "posts",
		"lang": lang,
	})
}

func showTags(c *gin.Context) {
	lang := getLang(c)
	tagCount := make(map[string]int)
	for _, post := range posts {
		for _, tag := range post.Tags {
			tagCount[tag]++
		}
	}
	c.HTML(http.StatusOK, "tags.html", gin.H{
		"tagCount": tagCount,
		"active":   "tags",
		"lang": lang,
	})
}

func showPostsByTag(c *gin.Context) {
	lang := getLang(c)
	tag := c.Param("tag")
	var filteredPosts []Post
	for _, post := range posts {
		if contains(post.Tags, tag) {
			filteredPosts = append(filteredPosts, post)
		}
	}
	c.HTML(http.StatusOK, "posts.html", gin.H{
		"posts":  filteredPosts,
		"active": "tags",
		"tag":    tag,
		"lang": lang,
	})
}

func contains(slice []string, item string) bool {
	for _, s := range slice {
		if s == item {
			return true
		}
	}
	return false
}

func showAdminLogin(c *gin.Context) {
	c.HTML(http.StatusOK, "admin_login.html", gin.H{})
}

func adminLogin(c *gin.Context) {
	password := c.PostForm("password")
	if password == adminPassword {
		c.SetCookie("admin", "true", 3600, "/", "", false, true)
		c.Redirect(http.StatusFound, "/admin/posts")
	} else {
		c.HTML(http.StatusOK, "admin_login.html", gin.H{
			"error": "密码错误",
		})
	}
}

func requireAdmin(c *gin.Context) {
	cookie, err := c.Cookie("admin")
	if err != nil || cookie != "true" {
		c.Redirect(http.StatusFound, "/admin")
		c.Abort()
		return
	}
	c.Next()
}

func adminPosts(c *gin.Context) {
	requireAdmin(c)
	c.HTML(http.StatusOK, "admin_posts.html", gin.H{
		"posts": posts,
	})
}

func showNewPost(c *gin.Context) {
	requireAdmin(c)
	c.HTML(http.StatusOK, "admin_edit_post.html", gin.H{})
}

func createPost(c *gin.Context) {
	requireAdmin(c)
	tagsStr := c.PostForm("tags")
	tags := strings.Split(tagsStr, ",")
	for i := range tags {
		tags[i] = strings.TrimSpace(tags[i])
	}
	post := Post{
		ID:          uuid.New().String(),
		Title:       c.PostForm("title"),
		TitleEN:     c.PostForm("title_en"),
		Content:     c.PostForm("content"),
		ContentEN:   c.PostForm("content_en"),
		Tags:        tags,
		PublishedAt: time.Now(),
	}
	posts = append(posts, post)
	savePosts()
	c.Redirect(http.StatusFound, "/admin/posts")
}

func showEditPost(c *gin.Context) {
	requireAdmin(c)
	id := c.Param("id")
	var post *Post
	for i := range posts {
		if posts[i].ID == id {
			post = &posts[i]
			break
		}
	}
	if post == nil {
		c.Status(http.StatusNotFound)
		return
	}
	c.HTML(http.StatusOK, "admin_edit_post.html", gin.H{
		"post":    post,
		"tagsStr": strings.Join(post.Tags, ", "),
	})
}

func updatePost(c *gin.Context) {
	requireAdmin(c)
	id := c.Param("id")
	for i := range posts {
		if posts[i].ID == id {
			tagsStr := c.PostForm("tags")
			tags := strings.Split(tagsStr, ",")
			for j := range tags {
				tags[j] = strings.TrimSpace(tags[j])
			}
			posts[i].Title = c.PostForm("title")
			posts[i].TitleEN = c.PostForm("title_en")
			posts[i].Content = c.PostForm("content")
			posts[i].ContentEN = c.PostForm("content_en")
			posts[i].Tags = tags
			savePosts()
			break
		}
	}
	c.Redirect(http.StatusFound, "/admin/posts")
}

func deletePost(c *gin.Context) {
	requireAdmin(c)
	id := c.Param("id")
	for i := range posts {
		if posts[i].ID == id {
			posts = append(posts[:i], posts[i+1:]...)
			savePosts()
			break
		}
	}
	c.Redirect(http.StatusFound, "/admin/posts")
}

func adminAbout(c *gin.Context) {
	requireAdmin(c)
	c.HTML(http.StatusOK, "admin_about.html", gin.H{
		"about":     aboutData,
		"hobbies":   strings.Join(aboutData.Hobbies, ", "),
		"hobbiesEN": strings.Join(aboutData.HobbiesEN, ", "),
	})
}

func saveAdminAbout(c *gin.Context) {
	requireAdmin(c)
	hobbiesStr := c.PostForm("hobbies")
	var hobbies []string
	if hobbiesStr != "" {
		hobbies = strings.Split(hobbiesStr, ",")
		for i := range hobbies {
			hobbies[i] = strings.TrimSpace(hobbies[i])
		}
	} else {
		hobbies = []string{}
	}

	hobbiesENStr := c.PostForm("hobbies_en")
	var hobbiesEN []string
	if hobbiesENStr != "" {
		hobbiesEN = strings.Split(hobbiesENStr, ",")
		for i := range hobbiesEN {
			hobbiesEN[i] = strings.TrimSpace(hobbiesEN[i])
		}
	} else {
		hobbiesEN = []string{}
	}

	aboutData.Name = c.PostForm("name")
	aboutData.Bio = c.PostForm("bio")
	aboutData.Location = c.PostForm("location")
	aboutData.Occupation = c.PostForm("occupation")
	aboutData.Email = c.PostForm("email")
	aboutData.Linkedin = c.PostForm("linkedin")
	aboutData.LinkedinURL = c.PostForm("linkedin_url")
	aboutData.Paragraph2 = c.PostForm("paragraph2")
	aboutData.Paragraph3 = c.PostForm("paragraph3")
	aboutData.Hobbies = hobbies

	aboutData.NameEN = c.PostForm("name_en")
	aboutData.BioEN = c.PostForm("bio_en")
	aboutData.Paragraph2EN = c.PostForm("paragraph2_en")
	aboutData.Paragraph3EN = c.PostForm("paragraph3_en")
	aboutData.HobbiesEN = hobbiesEN

	saveAboutData()
	c.Redirect(http.StatusFound, "/admin/about")
}

func uploadAvatar(c *gin.Context) {
	requireAdmin(c)
	file, header, err := c.Request.FormFile("avatar")
	if err != nil {
		c.Redirect(http.StatusFound, "/admin/about")
		return
	}
	defer file.Close()

	ext := filepath.Ext(header.Filename)
	if ext != ".jpg" && ext != ".jpeg" && ext != ".png" && ext != ".gif" {
		c.Redirect(http.StatusFound, "/admin/about")
		return
	}

	avatarPath := "/static/images/avatar" + ext
	out, err := os.Create("." + avatarPath)
	if err != nil {
		c.Redirect(http.StatusFound, "/admin/about")
		return
	}
	defer out.Close()

	_, err = io.Copy(out, file)
	if err != nil {
		c.Redirect(http.StatusFound, "/admin/about")
		return
	}

	aboutData.Avatar = avatarPath
	saveAboutData()
	c.Redirect(http.StatusFound, "/admin/about")
}

func uploadPostImage(c *gin.Context) {
	requireAdmin(c)
	file, header, err := c.Request.FormFile("image")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "无法获取图片"})
		return
	}
	defer file.Close()

	ext := filepath.Ext(header.Filename)
	if ext != ".jpg" && ext != ".jpeg" && ext != ".png" && ext != ".gif" && ext != ".webp" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "不支持的图片格式"})
		return
	}

	// 创建 posts 图片目录
	os.MkdirAll("./static/images/posts", 0755)

	// 使用 UUID 作为文件名
	filename := uuid.New().String() + ext
	imagePath := "/static/images/posts/" + filename
	out, err := os.Create("." + imagePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "无法保存图片"})
		return
	}
	defer out.Close()

	_, err = io.Copy(out, file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "保存图片失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"url": imagePath})
}
